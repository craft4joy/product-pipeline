---
name: grill-with-docs
description: A relentless interview on a feature's decision tickets, context first, which also writes the records (answers, reasons, glossary, rules) as we go.
disable-model-invocation: true
argument-hint: '[F-12] [<decision ticket numbers>]'
---

Call the Skill tool twice, for "grilling" and "domain-modeling". Everything below places that interview in a feature: what it reads first, what it works on, what it writes at the end.

Invoked with a feature id, and optionally decision ticket numbers to narrow it: `/grill-with-docs F-12`, `/grill-with-docs F-12 07`, `/grill-with-docs F-12 07 09`.

```mermaid
flowchart LR
    S["scope:<br/>decision tickets on the frontier"] --> T["triage by the gate"]
    T --> L["context lookup"]
    L --> Q["round of questions"]
    Q -->|answers reshape the frontier| L
    Q -->|frontier empty, PM confirms| C["closing round:<br/>rank by exception, reasons"]
    C --> R["resolve: Answer + reasons"]
    R --> M["fold back into the map"]
    M --> N["nudge /to-spec"]
```

## 1. Scope

1. Read the profile ([../pipeline-rules/PROFILE.md](../pipeline-rules/PROFILE.md)) and the feature's map.
2. A `Frozen:` line on the map → refuse and offer a linked idea, as [../wayfinder/STATE.md](../wayfinder/STATE.md), "A frozen feature" says. No map → say that `/wayfinder` charts one, and stop.
3. Pick the decision tickets:
   - Numbers named → those decision tickets
   - None named → the whole frontier
   - Frontier: [../wayfinder/TICKET-FORMAT.md](../wayfinder/TICKET-FORMAT.md)
4. Sort by `Type:`:
   - `grilling` → this session
   - `research` → a background sub-agent each, calling the Skill tool with "research"; findings to `material/`
   - `prototype`, `task` → named to the PM as work for `/wayfinder <ID>`, left open
5. **Claim** every decision ticket of this session before any work.

Done when the PM has seen, by name, what this session covers and what it leaves.

## 2. Triage by the gate

Only for a decision ticket whose `State:` line holds a state that has a gate in the profile's `gates`.

- A gated ticket that is still open meets its gate again at the start of every grilling session
- Put the gate's question per ticket, with a suggested answer, before any other question on it; the PM decides whether the gate is reached and has the last word
- Passes → it is grilled like any other; nothing is recorded on the ticket
- Fails → ruled out of scope, deferred per the profile's `deferred-outcome`, or not done, as section 4 says

## 3. The interview

The decision tickets are the roots of the design tree; their `Blocked by:` lines are its first edges; the questions each one opens are its branches.

- **Context first.** Before every round of questions, run the context lookup for the topics that round touches: [../domain-modeling/CONTEXT-LOOKUP.md](../domain-modeling/CONTEXT-LOOKUP.md). Its table decides what is asked, what is shown as already answered, and what is recommended.
- **Mode**, from the profile's `grilling:`
  - `frontier` (default): the whole frontier in one numbered round, as `grilling` describes
  - `one-at-a-time`: the same tree and the same recommended answers, one question per message, waiting for each answer
- **Facts are looked up, never asked.** In this order: the context lookup, the baseline, the code where it can be read, a background sub-agent that calls the Skill tool with "research". A round waits for a fact it depends on; the other questions go ahead. A fact found, or stated by the PM, is recorded under `### Facts` with its source ([../wayfinder/TICKET-FORMAT.md](../wayfinder/TICKET-FORMAT.md), "Answer"); what should hold as behaviour is asked as a decision.
- **A question only someone else can answer** is not put to the PM as a choice:
  - A `Consulted:` line in its Context → they were asked; go on with what they said
  - None → ask first: has this already been put to them? Yes → write `Consulted: <who>, <date>` into the Context and go on with what they said
  - No → leave its decision ticket open, with a pointer in its Context
  - Tell the PM to run `/to-questionnaire` for it; the document goes to `material/`
  - The answers come back as decision tickets with `Origin: questionnaire`
- **Reason per decision.** Asked as `domain-modeling` says; the reply settles it:
  - `yes` records no reason yet; the decision is shown in the closing round
  - `correct` records the shown suggestion for that decision
  - Own accept-plus-reason wording records that wording, only the prefix stripped
- **Interaction.** The map says `Interaction spec: required` ([../wayfinder/MAP-FORMAT.md](../wayfinder/MAP-FORMAT.md)) → for every screen a decision ticket in scope touches, ask the interaction questions too, one group per section of [../to-spec/INTERACTION-TEMPLATE.md](../to-spec/INTERACTION-TEMPLATE.md):
  - Navigation: where the user comes from, and who does not get there
  - Each element a user acts on: what they do, what happens, what is shown
  - Screen states: empty, loading, error, no permission; "not applicable" is an answer, with its cause
  - Such a decision's `reasons.md` entry carries the topic `interaction`; where it puts a behaviour rule in front of the user, its Answer names that rule's id
  - "How should it look or behave" is the question → offer a prototype before deciding: a decision ticket of type `prototype`, resolved as [../wayfinder/SKILL.md](../wayfinder/SKILL.md), "Decision tickets" says
  - The line is absent or `none`, and the answers describe screens → ask whether the feature needs an interaction spec; a yes is written to the map in the fold-back
- **Taken over.** A decision ticket with `Taken over:` in its Context ([../wayfinder/CATCH-UP.md](../wayfinder/CATCH-UP.md)): show the passage it points to; per rule in it ask whether it still holds, and for the original reason
  - "As built" or "as specified" alone is no reason ([../domain-modeling/REASONS-FORMAT.md](../domain-modeling/REASONS-FORMAT.md), "Entry")
  - Holds → the Answer states what the passage specifies, one decision per rule; no rejected options are invented
  - No reason found after the ask → the decision stands in the Answer with its id and no `reasons.md` entry; on resolving it gets its no-reason marker (marker format and cause per [../wayfinder/TICKET-FORMAT.md](../wayfinder/TICKET-FORMAT.md), "Facts" — cause `none given when asked`); that id counts as used when the next free one is taken
  - Pointing to an earlier Answer whose decision lacks an entry: the reason given → the entry is written under the id that Answer carries, `source:` that decision ticket; this one's Answer notes it under `### Facts`
  - No longer holds → decided anew, like any other question
- **A new question that is not a branch of a decision ticket in scope**: fog-or-decision-ticket test ([../wayfinder/SKILL.md](../wayfinder/SKILL.md), "Fog of war"); note it for the fold-back, do not chase it now.
- **Past the destination** → ruled out of scope, section 4.

Done when the frontier of the scope is empty, every fact is looked up, and the PM confirms the shared understanding.

## 4. Outcome per item

Before the outcomes, two rules of the interview that concern scope:

- Grill for the best solution. A wish is never trimmed in the interview because time might be short; it is ranked ([../to-spec/SPEC-RULES.md](../to-spec/SPEC-RULES.md), "Requirement ranking")
- Ranking is settled at the closing round, by exception: section 5. A must that would lean on a should or could: say so and settle it then

Every decision ticket of the session ends as exactly one of:

| Outcome | When | Recorded as |
|---|---|---|
| **Applied** | one or more decisions were taken; also "it stays as it is", with its reason; also a glossary-only item, or facts only | Answer + one `reasons.md` entry per decision with a PM-given reason, none for an Answer of facts only, none for a decision still without a PM-given reason after the ask and the closing round (a marked reasonless decision instead, marker per [../wayfinder/TICKET-FORMAT.md](../wayfinder/TICKET-FORMAT.md), "Facts"); `Status: resolved` |
| **Not done** | failed the gate, or sits past the destination, and is not planned elsewhere | `Status: out-of-scope`; entry in `out-of-scope.md`, `kind: not done` |
| **Deferred** | failed the gate, or sits past the destination, and goes on by the profile's `deferred-outcome` | `Status: out-of-scope`; entry in `out-of-scope.md`, `kind: deferred`; the idea is created with `Related to:` this feature and linked from the entry |
| **Still open** | waits for a fact, a questionnaire or a blocker | `Status: open` again; a pointer in its Context |

- A finding of a check that the PM accepts as it is: Applied, recorded as [../domain-modeling/REASONS-FORMAT.md](../domain-modeling/REASONS-FORMAT.md), "Known gaps" says (topic `known-gap`)
- A finding of a check that ends Not done or Deferred while its effect remains after release: ask whether it is also a known gap; yes → the `known-gap` decision is recorded too, as that section says, so the spec shows it
- An item that reverses an active decision: show the old decision with its reason next to the new wish; Applied supersedes it
  - On resolving, write the superseded trail (per "Superseding" in [../domain-modeling/REASONS-FORMAT.md](../domain-modeling/REASONS-FORMAT.md) and "Header lines" in [../wayfinder/TICKET-FORMAT.md](../wayfinder/TICKET-FORMAT.md)), even with no entry
  - A frozen predecessor is written nowhere (per "Superseding" in [../domain-modeling/REASONS-FORMAT.md](../domain-modeling/REASONS-FORMAT.md))
- An item that brings an exclusion back: show the entry of `out-of-scope.md` first; Applied removes it there
- When the next `to-spec` run will cover this decision ticket in a changelog entry ([../pipeline-rules/CHANGELOG-RULES.md](../pipeline-rules/CHANGELOG-RULES.md)): per Applied decision, collect what that file requires at the feature's state now (reversible, reach, what it causes for whoever builds) into the entry's `Consequences:` line

## 5. Resolve and fold back

In one go, at the end of the session.

1. **Closing round.** Before anything is written, show both parts all at once:
   - **Rank, by exception.** The closing rank question lists every decision taken in the session and asks `Is anything NOT a must?`
     - Decisions named as exceptions are `should` or `could`, as named; write each as its `Rank:` line
     - None named means every decision stands `must`, unlabelled
     - A rank given during a decision stands as given; naming no exception for it leaves it standing
     - A must that would lean on a should or could: say so and settle it here
   - **Reasons.** The closing reasons list shows the suggested reason per decision, all at once:
     - Default is none accepted; nothing is recorded without explicit agreement
     - Only explicitly agreed or PM-given reasons are recorded at closing
     - Already-given reasons — PM-given during their decision or already on record — are shown in a separate distinguished group, apart from agent suggestions, and are not re-agreed
     - The list for agreement holds exactly the decisions with no reason recorded; the already-given group and decisions already settled with a reason are not in it
     - Each listed item shows its short title plus the labelled suggested reason again
       - An item with no suggestion shown carries none here; own wording still records for it
   - **Closing replies, per item:**
     - Closing `correct` records that suggestion for that decision
     - The PM's own wording at closing is recorded instead, as written
     - `none`, or nothing, leaves the decision reasonless (marked on resolving per [../wayfinder/TICKET-FORMAT.md](../wayfinder/TICKET-FORMAT.md), "Facts", step 2)
     - An item left at closing is asked once only and never again later
2. **Records.** Per Applied decision ticket, `domain-modeling` writes the Answer (with a no-reason marker per [../wayfinder/TICKET-FORMAT.md](../wayfinder/TICKET-FORMAT.md), "Facts" for each decision still without a PM-given reason after the ask and the closing round) and one `reasons.md` entry per decision with a PM-given reason, including a reason agreed at closing, none for a fact and none for a marked decision (a decision with no PM-given reason) ("Record on resolving a decision ticket"); per Not done or Deferred item, the `out-of-scope.md` entry.
3. **Status.** Set each decision ticket's `Status:` as section 4 says; a ticket settled `resolved` or `out-of-scope` moves to `tickets/closed/` in the same operation, links recomputed ([../wayfinder/TICKET-FORMAT.md](../wayfinder/TICKET-FORMAT.md), "Claim and resolve"); `claimed` does not move.
4. **Map**, per [../wayfinder/MAP-FORMAT.md](../wayfinder/MAP-FORMAT.md):
   - Decisions so far: one line per resolved decision ticket, by name, with gist and decision ids
   - Not yet specified: graduate every patch the answers made specifiable into new decision tickets ([../wayfinder/SKILL.md](../wayfinder/SKILL.md), "File items"), each with `State:` set to the map's `State:` of this moment; clear each graduated patch; a patch that is already a live decision ticket is cleared without a new one; add fog the session surfaced
   - `State:` is not touched
   - `Interaction spec:` set or changed, only when the PM decided it in this session
5. **Report**, by name: what was applied, what was ruled out, what stays open and what it waits for, what is new on the frontier.
6. **Nudge.**
   - Anything applied or ruled out → `/to-spec <ID>`
   - Frontier not empty → `/grill-with-docs <ID>` again
   - A decision shifted the problem or the proposed solution → `/wayfinder <ID>` to redraft the destination
