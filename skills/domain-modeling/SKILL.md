---
name: domain-modeling
description: Build and sharpen a project's domain model and its decision records. Use when discussing product terminology, writing or editing a GLOSSARY.md, resolving a decision ticket, or recording a decision's reason, a product rule or an out-of-scope entry.
---

# Domain Modeling

Actively build and sharpen the project's domain model as you design. This is the *active* discipline: challenging terms, inventing edge-case scenarios, and writing the glossary and decisions down the moment they crystallise. (Merely *reading* `GLOSSARY.md` for vocabulary is not this skill: that's a one-line habit any skill can do. This skill is for when you're changing the model, not just consuming it.)

## File structure

Most repos have a single [bounded context](https://martinfowler.com/bliki/BoundedContext.html), in the DDD sense: one `GLOSSARY.md` at the root of the docs home (`../pipeline-rules/PROFILE.md`, "Docs": `docs/` of the `write-code.repo` checkout with `docs.home: code-repo`, else the workspace root). If a `GLOSSARY-MAP.md` exists at the root, there are several contexts: product parts with their own language (multi-context), or one per code repo with a shared root `GLOSSARY.md` (multi-repo); the map points to where each glossary lives and how the contexts relate. Which glossary a term goes to: [GLOSSARY-FORMAT.md](./GLOSSARY-FORMAT.md), "Where a term goes".

What this skill writes, each in its one home ([../pipeline-rules/LAYOUT.md](../pipeline-rules/LAYOUT.md)):

| Home | Holds | Format |
|---|---|---|
| `GLOSSARY.md`; with a map also `glossary/<context>/GLOSSARY.md` | terms | [GLOSSARY-FORMAT.md](./GLOSSARY-FORMAT.md) |
| `GLOSSARY-MAP.md` | contexts, their glossaries and repos, relationships; a new relationship found while grilling is added here | [GLOSSARY-FORMAT.md](./GLOSSARY-FORMAT.md) |
| `features/<band>/<ID>/tickets/<band>/NN-<slug>.md`, `## Answer` | what was decided, what was rejected; facts with their source | [../wayfinder/TICKET-FORMAT.md](../wayfinder/TICKET-FORMAT.md) |
| `features/<band>/<ID>/reasons.md` | every decision with a PM-given reason: title, reason, status | [REASONS-FORMAT.md](./REASONS-FORMAT.md) |
| `rules/<topic>.md` | product rules across features | [RULE-FORMAT.md](./RULE-FORMAT.md) |
| `features/<band>/<ID>/out-of-scope.md` | every exclusion of the feature | [OUT-OF-SCOPE-FORMAT.md](./OUT-OF-SCOPE-FORMAT.md) |

Create files lazily: only when you have something to write. If no `GLOSSARY.md` exists, create one when the first term is resolved. The same holds for `reasons.md`, `out-of-scope.md` and `rules/`.

## During the session

### Start from what is on record

Run the context lookup before a question is put to the user: [CONTEXT-LOOKUP.md](./CONTEXT-LOOKUP.md). It is the single definition of what is read, in which order, and what to do with what is found.

- An active entry in `reasons.md` is settled; it is reopened only on the user's word, as a new decision ticket whose decision supersedes it
- Every recommended answer names what it rests on: the rule, or the precedent with its reason
  - That basis is on record; a suggested reason is the agent's own, shown separately and labelled
  - Neither counts as the PM's reason for the new decision unless the PM gives or adopts it for that decision

### Challenge against the glossary

When the user uses a term that conflicts with the existing language in `GLOSSARY.md`, call it out immediately. "Your glossary defines 'cancellation' as X, but you seem to mean Y. Which is it?"

### Sharpen fuzzy language

When the user uses vague or overloaded terms, propose a precise canonical term. "You're saying 'account': do you mean the Customer or the User? Those are different things."

### Discuss concrete scenarios

When domain relationships are being discussed, stress-test them with specific scenarios. Invent scenarios that probe edge cases and force the user to be precise about the boundaries between concepts.

### Cross-reference with the records and the code

When the user states how something works, check whether the records, the baseline and the code agree. If you find a contradiction, surface it: "The baseline says entire Orders are cancelled, but you just said partial cancellation is possible. Which is right?"

### Update GLOSSARY.md inline

When a term is resolved, update `GLOSSARY.md` right there. Don't batch these up: capture them as they happen. Use the format in [GLOSSARY-FORMAT.md](./GLOSSARY-FORMAT.md).

`GLOSSARY.md` should be totally devoid of implementation details. Do not treat `GLOSSARY.md` as a spec, a scratch pad, or a repository for decisions or rules. It is a glossary and nothing else.

### Ask for the reason

Ask for the reason of every decision before the conversation moves on, not only the rare ones. A reason the PM did not give is never recorded.

The reply grammar, one owner (this section; `grilling` and `grill-with-docs` link here). Replies to a question of a round:

- `yes` accepts the decision only; no reason is recorded
  - A bare `yes` stands as answered; no second ask; its Answer carries the no-reason marker
- `correct` where a `Suggested reason (mine)` line is shown accepts the decision and adopts that suggestion
  - The adopted suggestion is the PM's reason for that decision, recorded as the PM-agreed reason; no `adopted` mark is written
- `correct` where no suggestion line is shown means `yes`: the decision only, no reason
- "yes, because x" or "correct, because x" (any clear accept-plus-reason phrasing; the forms are not a closed list) accepts the decision and records the PM's own wording `x`, only the prefix stripped, not rewritten or polished
  - With a suggestion shown, the own wording replaces it
- A question with no suggestion line carries a `Reason?` line (see `grilling`) that asks for the PM's reason; the reply to it follows the bullets above
- In a multi-question round:
  - Tokens may be named per question, e.g. `Q1 correct, Q2 yes`; a named token settles only its own question and overrides the bare reply
  - Bare `yes` to the round accepts every decision and rejects every suggestion
  - One bare `correct` to the round accepts every decision and adopts every suggestion shown in it (nine suggestions, one `correct`); a question with no suggestion shown is settled as `yes`
- A suggestion adopted or given for one decision counts for that decision only, never for another

- Still none after the ask → no entry
- The decision stands in its Answer, complete
- Its id counts as used and is never reused
- On resolving, write its no-reason marker; format and causes: [../wayfinder/TICKET-FORMAT.md](../wayfinder/TICKET-FORMAT.md), "Answer"
- A marked decision is settled: the context lookup does not re-ask its reason, and check files no finding for it

What counts as a PM-given reason, and what never counts: [REASONS-FORMAT.md](./REASONS-FORMAT.md), "Entry".

### Record on resolving a decision ticket

Written when the decision ticket resolves, in one go, in this order:

1. **Answer** in the decision ticket: its shape, headings, facts and no-reason marker are owned by [../wayfinder/TICKET-FORMAT.md](../wayfinder/TICKET-FORMAT.md), "Answer"
2. **One entry per decision with a PM-given reason** in `reasons.md`, per [REASONS-FORMAT.md](./REASONS-FORMAT.md): the next free ids, the decision ticket as `source:`, topics reused before invented; the topic `interaction` for a decision about navigation, an element or a screen state. A PM-given reason here includes an adopted suggestion (`correct`) and own accept-plus-reason wording, given during the decision (grammar above). A decision still without a PM-given reason after the ask gets no entry and no registry line, and carries its no-reason marker in its Answer (step 1)
3. **Core**: mark the entry when the three bars of "Core" in that file hold
4. **Superseding**: a decision that reverses an active one writes the superseded trail per "Superseding" in [REASONS-FORMAT.md](./REASONS-FORMAT.md) and "Header lines" in [../wayfinder/TICKET-FORMAT.md](../wayfinder/TICKET-FORMAT.md)
   - On resolving: write the old decision ticket's mapping and this decision ticket's claim, even with no entry
   - A frozen predecessor is written nowhere (per "Superseding" in [REASONS-FORMAT.md](./REASONS-FORMAT.md))

- The reason is written only in `reasons.md`; the rejected options only in the Answer
- `Status:`, `Resolved:`, the map's Decisions so far line and the move to `tickets/closed/` are written by `wayfinder`, which owns them: [../wayfinder/TICKET-FORMAT.md](../wayfinder/TICKET-FORMAT.md), "Claim and resolve"; this skill writes none of them

### A reason holds beyond the feature → product rule

Offer a rule in either case named in [RULE-FORMAT.md](./RULE-FORMAT.md), "When a rule is written". The second case is found by the promotion pass over every feature, frozen and closed included ([PROMOTION-PASS.md](./PROMOTION-PASS.md)); while writing an entry, a grep for its topic is only a quick look. A promoted rule goes to `rules/`.

- The user confirms → write the rule at once, update `rules/README.md`, append the `Rule:` line to every source entry
- A later decision that follows an existing rule gets `Rule:` too; the rule's `Source:` stays as it is

### A decision contradicts a rule

Never silent. Ask before moving on, then follow one of the three outcomes in [RULE-FORMAT.md](./RULE-FORMAT.md), "When a decision contradicts a rule". An exception is recorded with the PM's word even when the PM gave no reason: [RULE-FORMAT.md](./RULE-FORMAT.md), "Exception without a reason".

### Something is ruled out of the feature

Write the entry to the feature's `out-of-scope.md` per [OUT-OF-SCOPE-FORMAT.md](./OUT-OF-SCOPE-FORMAT.md), with its reason and its kind.

- Deferred: the idea file is created per [../triage/IDEA-FORMAT.md](../triage/IDEA-FORMAT.md), with `Status: needs-triage` in `ideas/open/` and `Related to:` this feature, and linked from the entry
- Not here: a declined idea; that is `.out-of-scope/` at the repo root, written by `triage`

### Update every home a new fact touches

A settled decision or fact rarely lands in one file. Before moving on, walk the homes and update each one it touches:

- A term it coins or sharpens → `GLOSSARY.md`
- What was decided → the decision ticket's Answer
- Its PM-given reason → `reasons.md`; no PM-given reason → no entry, the Answer is the record, with its no-reason marker
- An active entry it reverses → that entry's status
- The superseded trail it creates → the old decision ticket's header mapping and this decision ticket's header claim, even with no entry (formats and frozen handling per "Superseding" in [REASONS-FORMAT.md](./REASONS-FORMAT.md) and "Header lines" in [../wayfinder/TICKET-FORMAT.md](../wayfinder/TICKET-FORMAT.md))
- A rule written from it, or changed or retired by it → the rule's `Source:` and the entry's `Rule:`
- A rule it follows → the entry's `Rule:` only
- A rule it deviates from → the entry's `Deviates:`
- An exclusion it creates → `out-of-scope.md`
- An exclusion it brings back into scope → removed from `out-of-scope.md`, as that format file says
- A statement in the baseline it contradicts → surfaced to the user; the baseline is not written here

Each home holds its own part only; everything else links.
