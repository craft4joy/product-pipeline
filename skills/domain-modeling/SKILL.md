---
name: domain-modeling
description: Build and sharpen a project's domain model and its decision records. Use when discussing product terminology, writing or editing a GLOSSARY.md, resolving a decision ticket, or recording a decision's reason, a product rule or an out-of-scope entry.
---

# Domain Modeling

Actively build and sharpen the project's domain model as you design: challenge terms, invent edge-case scenarios, and write each term into the glossary the moment it is resolved; decisions are written when their decision ticket resolves. Merely reading `GLOSSARY.md` for vocabulary is not this skill; this skill is for changing the model.

No feature id given: infer it and state it, per [../pipeline-rules/SKILL-RULES.md](../pipeline-rules/SKILL-RULES.md), "Which feature is meant". The PM is the person you work with.

## What this skill writes

Each in its one home ([../pipeline-rules/LAYOUT.md](../pipeline-rules/LAYOUT.md)); the glossary is at the docs home ([../pipeline-rules/PROFILE.md](../pipeline-rules/PROFILE.md), "Docs"):

| Home | Holds | Format |
|---|---|---|
| `GLOSSARY.md`, `GLOSSARY-MAP.md`, `glossary/<context>/GLOSSARY.md` | terms; with a map, several contexts | [GLOSSARY-FORMAT.md](./GLOSSARY-FORMAT.md) |
| decision ticket, `## Answer` | what was decided and rejected; facts with their source | [../wayfinder/TICKET-FORMAT.md](../wayfinder/TICKET-FORMAT.md) |
| `reasons.md` of the feature | every decision with a PM-given reason | [REASONS-FORMAT.md](./REASONS-FORMAT.md) |
| `rules/<topic>.md` | product rules across features | [RULE-FORMAT.md](./RULE-FORMAT.md) |
| `out-of-scope.md` of the feature | every exclusion | [OUT-OF-SCOPE-FORMAT.md](./OUT-OF-SCOPE-FORMAT.md) |

Create a file only when there is something to write. Each home holds its own part only; everything else links. The baseline is never written here: a statement in it that a decision contradicts is put to the PM as a question, before anything is written.

## During the session

### Start from what is on record

Run [CONTEXT-LOOKUP.md](./CONTEXT-LOOKUP.md) before the first question of a round is put to the PM (a clash with the glossary is still called out as soon as you see it); it defines what is read, in which order, and what to do with what is found.

- An active entry in `reasons.md` is settled; it is reopened only on the PM's word, as a new decision ticket whose decision supersedes it
- Every recommended answer names what it rests on: the rule, or the precedent with its reason
  - A suggested reason is the agent's own, shown separately and labelled
  - Neither the basis nor the suggested reason counts as the PM's reason unless the PM gives or adopts it for that decision

### Challenge, sharpen, stress-test

- A term that conflicts with `GLOSSARY.md`: call it out at once. "Your glossary defines 'cancellation' as X, but you seem to mean Y. Which is it?"
- A vague or overloaded term: propose a precise canonical term. "You're saying 'account': do you mean the Customer or the User?"
- Relationships under discussion: invent concrete scenarios that probe edge cases and force precision at the boundaries between concepts
- The PM says how something works: check the records, the baseline and the code. A contradiction is put to the PM as a question and settled before it is recorded: "The baseline says entire Orders are cancelled, but you just said partial cancellation is possible. Which is right?"

### Update GLOSSARY.md inline

Update `GLOSSARY.md` the moment a term is resolved, per [GLOSSARY-FORMAT.md](./GLOSSARY-FORMAT.md). It holds terms and nothing else: no implementation detail, no spec, no scratch notes, no decisions or rules.

### Ask for the reason

Ask for the reason of every decision before the conversation moves on (a round is the set of questions put to the PM at once). A reason the PM did not give is never recorded.

The reply grammar has this one owner (`grilling` and `grill-with-docs` link here). Replies to a question of a round:

- `yes` accepts the decision only; a bare `yes` stands as answered, no second ask; the Answer carries the no-reason marker
- `correct` with a `Suggested reason (mine)` line shown accepts the decision and adopts that suggestion as the PM's reason; no `adopted` mark is written
- `correct` with no suggestion line shown means `yes`
- "yes, because x" or "correct, because x" (any clear accept-plus-reason phrasing) accepts the decision and records the PM's own wording `x`, only the prefix stripped; it replaces a shown suggestion
- A question with no suggestion line carries a `Reason?` line (see `grilling`); the reply follows the bullets above
- A suggestion adopted or given for one decision counts for that decision only
- In a multi-question round:
  - Tokens may be named per question, `Q1 correct, Q2 yes`; a named token settles only its question and overrides the bare reply
  - Bare `yes` accepts every decision and rejects every suggestion
  - One bare `correct` accepts every decision and adopts every suggestion shown; a question with no suggestion is settled as `yes`

Still no reason after the ask:

- No entry; the decision stands in its Answer, complete, with its no-reason marker (format and causes: [../wayfinder/TICKET-FORMAT.md](../wayfinder/TICKET-FORMAT.md), "Facts")
- Its id counts as used and is never reused
- The decision is settled: the context lookup does not re-ask its reason, and the `check` skill files no finding for it

What counts as a PM-given reason, and what never does: [REASONS-FORMAT.md](./REASONS-FORMAT.md), "Entry".

### Record on resolving a decision ticket

Written in one go, in this order:

1. **Answer** in the decision ticket: shape, headings, facts and no-reason marker per [../wayfinder/TICKET-FORMAT.md](../wayfinder/TICKET-FORMAT.md), "Answer"
2. **One entry per decision with a PM-given reason** in `reasons.md` per [REASONS-FORMAT.md](./REASONS-FORMAT.md): next free ids, the decision ticket as `source:`, topics reused before invented. An adopted suggestion and own accept-plus-reason wording both count as PM-given. A decision without one gets no entry and no registry line. Topics: reuse one from `rules/` or another feature's `reasons.md`; invent one only when none fits
3. **Core**: mark the entry when the three bars of "Core" in that file hold
4. **Superseding**: a decision that reverses an active one writes the trail per "Superseding" in [REASONS-FORMAT.md](./REASONS-FORMAT.md) and "Header lines" in [../wayfinder/TICKET-FORMAT.md](../wayfinder/TICKET-FORMAT.md); the header mapping and claim are written even with no entry; a frozen predecessor is written nowhere
5. **Read back** what steps 1 to 4 wrote: the Answer has one heading per decision, each decision with a PM-given reason has its entry with the right source and topics, each decision without a PM-given reason has its marker, a known gap carries its tag, and a superseded entry's heading names its successor (when the successor has no entry, the heading is not changed; the header lines carry the trail). A failure: stop and report which decision and what is missing; no report of success

The reason is written only in `reasons.md`; the rejected options only in the Answer. `Status:`, `Resolved:`, the map's Decisions so far line and the move to `tickets/closed/` belong to `wayfinder`: [../wayfinder/TICKET-FORMAT.md](../wayfinder/TICKET-FORMAT.md), "Claim and resolve". This skill writes none of them.

A term resolved on the way goes to `GLOSSARY.md` as above; read it back the same way (the term is there, with no implementation detail).

### A reason holds beyond the feature: product rule

Offer a rule in either of the two cases of [RULE-FORMAT.md](./RULE-FORMAT.md), "When a rule is written". The second case is found by the promotion pass over every feature, frozen and closed included ([PROMOTION-PASS.md](./PROMOTION-PASS.md)); a grep for the topic while writing an entry is only a quick look.

- The PM confirms: write the rule at once in `rules/`, update `rules/README.md`, append `Rule:` to every source entry, then read back the rule file, the index line and the `Rule:` lines
- A later decision that follows an existing rule gets `Rule:` too; the rule's `Source:` stays

### A decision contradicts a rule

Never silent. Ask before moving on, then follow one of the three outcomes in [RULE-FORMAT.md](./RULE-FORMAT.md), "When a decision contradicts a rule". An exception is recorded with the PM's word even without a reason: "Exception without a reason" there.

### Something is ruled out of the feature

Write the entry to the feature's `out-of-scope.md` per [OUT-OF-SCOPE-FORMAT.md](./OUT-OF-SCOPE-FORMAT.md), with its reason and its kind; read it back.

- Deferred: create the idea file per [../triage/IDEA-FORMAT.md](../triage/IDEA-FORMAT.md) (`Status: needs-triage`, `Related to:` this feature, in `ideas/open/`) and link it from the entry
- A declined idea is not this: that is `.out-of-scope/`, written by `triage`

### Known gaps

A decision "left as it is" is a known gap, tagged in its Answer heading: [REASONS-FORMAT.md](./REASONS-FORMAT.md), "Known gaps".

## Done when

- Every decision resolved in the session is in its Answer, and in `reasons.md` when it has a PM-given reason
- Every term resolved is in the glossary
- Every record written was read back
- Last line, the next step: run the command in [../pipeline-rules/SKILL.md](../pipeline-rules/SKILL.md), "Next step" and print its line
