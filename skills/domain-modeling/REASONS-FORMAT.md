# Reasons format

`features/<band>/<ID>/reasons.md`. One list of the feature's decisions that have a PM-given reason. Each entry is the decision record (an ADR in Nygard's sense): title, reason, status and successor. A decision with no PM-given reason has no entry here; it stands complete in its decision ticket's Answer, and its id is still its own: changelog line, review row, trace comment and spec tag use it, its link target is the decision ticket, and its `Consequences:` sit in its no-reason marker. What was decided, in detail, is in the Answer.

```markdown
# Reasons — F-12

Entries are never rewritten; only the status changes when superseded, and a `Rule:` line may be appended.

## D-23 Partial months are charged per full day — active · core
source: tickets/closed/07-rounding-of-partial-months.md · 2026-12-10 · targets: product-part: B · topics: billing
- Reason: customers compare the invoice with the calendar

## D-24 Downgrade uses the same rounding — active
source: tickets/closed/07-rounding-of-partial-months.md · 2026-12-10 · supersedes D-11 · topics: billing
- Reason: one rule for every partial period
- Rule: rules/billing.md#one-rounding-rule

## D-11 Downgrade is prorated per half month — superseded by D-24
source: tickets/closed/03-downgrade.md · 2026-12-02 · topics: billing
- Reason: matched the old invoice layout
```

## Entry

- Heading: `## D-{n} {title} — {active | superseded by D-x | superseded by F-ID D-x}[ · core]` (status and successor, the ADR's status line); the successor is qualified with its feature id when it sits in another feature
- The title states the decision in one line, so the file reads as a list of what holds
- Ids count up per feature, never reused; an id that stands in an Answer without an entry here (no PM-given reason) counts as used and is never reused
- Meta line: `source: {decision ticket} · {date} · [supersedes D-x ·] [targets: … ·] topics: …`
  - `supersedes` bare for a decision in this feature; qualified `supersedes F-01 D-02` when the superseded decision sits in another feature
  - `targets:` only when the decision is narrower than the feature's own targets
  - `topics:` required, 1..n; reuse a topic already used in `rules/` or in another feature before inventing one; the topic `interaction` marks a decision whose Answer describes navigation, an element or a screen state, and `to-spec` renders it in the interaction spec (`../to-spec/INTERACTION-TEMPLATE.md`)
- `Reason:` 1..n — required for an entry; a reason the PM did not give is never recorded
  - Counts as given by the PM:
    - stated by the PM in the session
    - agent wording the PM explicitly adopts as their reason for that decision
  - Never counts as the PM's reason:
    - rationale inferred from the Answer, including its Rejected options
    - a pattern from the tech-documentation or a precedent
    - plausibility alone
    - "that is how it works today" — not a reason; ask for the original reason
  - None given → ask for it before moving on
  - Still none → no entry; the decision stands in its decision ticket's Answer, complete, and its id counts as used and is never reused
  - The marker for such a decision (id, cause, date) lives under `### Facts` in its owning Answer ([../wayfinder/TICKET-FORMAT.md](../wayfinder/TICKET-FORMAT.md), "Facts"); a marked id gets no entry here and no registry line — no line of any kind in this file
- `Rule:` optional — the product rule written from this reason, changed by this decision, or followed by it
- `Deviates:` optional — `rules/<file>.md#<section> — Reason: …` when the decision is a deliberate exception; with no PM-given reason the exception is a Facts bullet in the Answer instead ([RULE-FORMAT.md](./RULE-FORMAT.md), "Exception without a reason")
- `Consequences:` optional — downstream effects that are not obvious; also the home of what a changelog entry needs: `Reversible: yes/no`, `Reach: …`, `For whoever builds: …`; when each is required: `../pipeline-rules/CHANGELOG-RULES.md`; a decision with no entry keeps them in its no-reason marker (`../wayfinder/TICKET-FORMAT.md`, "Facts")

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

A decision "left as it is". `to-spec` renders these under Known gaps. The Answer heading of every known gap carries the tag `· known gap`, e.g. `### Rounding of drafts left as it is (D-31) · known gap`. A reason, when there is one, is an entry with the topic `known-gap`; with no reason the tagged heading and its no-reason marker stand alone. Two cases:

- A finding of a check that the PM accepts as it is: a known gap with or without a reason
- A finding of a check ruled out of scope whose effect remains after release, and the PM confirms it is a known gap: the tagged Answer heading (and the entry, when there is a reason) besides the `out-of-scope.md` entry; the decision ticket keeps `Status: out-of-scope` and gets the Answer heading for the id

## Superseding

- Entry-carrying trail, unchanged: new decision reverses an old one → new entry with `supersedes D-x`; the old heading becomes `— superseded by D-y`; nothing else in the old entry changes
  - Cross-feature, old feature not frozen: the new entry's meta is qualified, `supersedes F-01 D-02`; the old heading names the successor qualified, `— superseded by F-03 D-01`
  - Cross-feature, old feature frozen: no heading change there — see "Frozen predecessor" below
- The old decision ticket's Answer stays as written, byte-for-byte; supersession changes only its header line ([../wayfinder/TICKET-FORMAT.md](../wayfinder/TICKET-FORMAT.md), "Header lines")
- With or without an entry on either side, the header lines are still written:
  - The old decision ticket's header maps the id on its one `Superseded by:` line
  - The superseding decision ticket's header claims it on its one `Supersedes:` line, even with no entry
- Frozen predecessor: a decision in a later feature superseding a frozen feature's decision writes nothing in the frozen feature — no `Superseded by:` line, no Answer change, no heading or meta change ([../wayfinder/STATE.md](../wayfinder/STATE.md), "The frozen rule")
  - The claim stands qualified on the superseding decision ticket, e.g. `F-01 D-02`
  - A superseding entry, where one exists, carries the qualified meta, `supersedes F-01 D-02`
- The old entry had `Rule:` → ask: keep, change or retire the rule
- The old entry had `Deviates:` → ask whether the exception is still needed
