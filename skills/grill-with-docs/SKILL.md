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
    Q -->|frontier empty| C["one line: what the session covered"]
    C -->|PM confirms| R["resolve: Answer + reasons"]
    C -->|PM corrects: nothing written| Q
    R --> M["fold back into the map"]
    M --> N["nudge /to-spec"]
```

## 1. Scope

1. Read the profile ([../pipeline-rules/PROFILE.md](../pipeline-rules/PROFILE.md)) and the feature's map.
2. A `Frozen:` line on the map → the one frozen question, [../wayfinder/STATE.md](../wayfinder/STATE.md), "The frozen rule". No map → say that `/wayfinder` charts one, and stop.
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

- A gated decision ticket that is still open meets its gate again at the start of every grilling session
- Put the gate's question per decision ticket, with a suggested answer, before any other question on it; the PM decides whether the gate is reached and has the last word
- Passes → it is grilled like any other; nothing is recorded on the decision ticket
- Fails → ruled out of scope, deferred per the profile's `deferred-outcome`, or not done, as section 4 says

## 3. The interview

The decision tickets are the roots of the design tree; their `Blocked by:` lines are its first edges; the questions each one opens are its branches.

- **Context first.** Before every round of questions, run the context lookup for the topics that round touches: [../domain-modeling/CONTEXT-LOOKUP.md](../domain-modeling/CONTEXT-LOOKUP.md). Its table decides what is asked, what is shown as already answered, and what is recommended.
- **Mode**: the whole frontier in one numbered round, as `grilling` describes
- **Terms are read from `GLOSSARY.md` at the docs home** (`../pipeline-rules/PROFILE.md`, "Docs"), via `GLOSSARY-MAP.md` when the repo has one.
- **Facts are looked up, never asked.** In this order: the context lookup, the baseline (`baseline/<product>/`, or `docs/baseline/<product>/` of the code repo with `baseline.home: code-repo`; with several products, the folder of the product the decision ticket touches), the code where it can be read, a background sub-agent that calls the Skill tool with "research". A round waits for a fact it depends on; the other questions go ahead. A fact found, or stated by the PM, is recorded under `### Facts` with its source ([../wayfinder/TICKET-FORMAT.md](../wayfinder/TICKET-FORMAT.md), "Answer"); what should hold as behaviour is asked as a decision.
- **A question only someone else can answer** is not put to the PM as a choice:
  - A `Consulted:` line in its Context → they were asked; go on with what they said
  - None → ask first: has this already been put to them? Yes → write `Consulted: <who>, <date>` into the Context and go on with what they said
  - No → leave its decision ticket open, with a pointer in its Context
  - Tell the PM to run `/to-questionnaire` for it; the document goes to `material/`
  - The answers come back as decision tickets with `Origin: questionnaire`
- **Reason per decision.** Asked as `domain-modeling` says; the reply settles it:
  - `yes` records no reason and stands as answered; no second ask; on resolving its Answer carries the no-reason marker
  - `correct` records the shown suggestion for that decision
  - Own accept-plus-reason wording records that wording, only the prefix stripped
- **Rank in the reply.** The PM names a rank in its reply to a decision, in its own words; the default is `must`
  - The agent may recommend a lower rank in the question, with its reason
  - A rank below `must` is named → the agent says in the same round which `must` decisions of the session depend on it, if any; the PM settles that in the next reply
  - Nobody names a rank → nothing is asked; a named rank is written as the decision's `Rank:` line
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

Done when the frontier of the scope is empty, except the `prototype` and `task` decision tickets named in section 1 and left open, and every fact is looked up; the PM's confirmation follows in section 5.

## 4. Outcome per item

Before the outcomes, two rules of the interview that concern scope:

- Grill for the best solution. A wish is never trimmed in the interview because time might be short; it is ranked ([../to-spec/SPEC-RULES.md](../to-spec/SPEC-RULES.md), "Requirement ranking")
- Rank is named in the PM's reply to its decision, default `must` (section 3, "Rank in the reply"); no rank question is asked

Every decision ticket of the session ends as exactly one of:

| Outcome | When | Recorded as |
|---|---|---|
| **Applied** | one or more decisions were taken; also "it stays as it is", with its reason; also a glossary-only item, or facts only | Answer + one `reasons.md` entry per decision with a PM-given reason, none for an Answer of facts only, none for a decision still without a PM-given reason after the ask (a marked reasonless decision instead, marker per [../wayfinder/TICKET-FORMAT.md](../wayfinder/TICKET-FORMAT.md), "Facts"); `Status: resolved` |
| **Not done** | failed the gate, or sits past the destination, and is not planned elsewhere | `Status: out-of-scope`; entry in `out-of-scope.md`, `kind: not done` |
| **Deferred** | failed the gate, or sits past the destination, and goes on by the profile's `deferred-outcome` | `Status: out-of-scope`; entry in `out-of-scope.md`, `kind: deferred`; the idea is created with `Related to:` this feature and linked from the entry |
| **Still open** | waits for a fact, a questionnaire or a blocker | `Status: open` again; a pointer in its Context |

- A finding of a check that the PM accepts as it is: Applied, a known gap with or without a reason, recorded as [../domain-modeling/REASONS-FORMAT.md](../domain-modeling/REASONS-FORMAT.md), "Known gaps" says (Answer heading tagged `· known gap`; topic `known-gap` when there is a reason)
- A finding of a check that ends Not done or Deferred while its effect remains after release: ask whether it is also a known gap; yes → the `known-gap` decision is recorded too, as that section says, so the spec shows it
- An item that reverses an active decision: show the old decision with its reason next to the new wish; Applied supersedes it
  - On resolving, write the superseded trail (per "Superseding" in [../domain-modeling/REASONS-FORMAT.md](../domain-modeling/REASONS-FORMAT.md) and "Header lines" in [../wayfinder/TICKET-FORMAT.md](../wayfinder/TICKET-FORMAT.md)), even with no entry
  - A frozen predecessor is written nowhere (per "Superseding" in [../domain-modeling/REASONS-FORMAT.md](../domain-modeling/REASONS-FORMAT.md))
- An item that brings an exclusion back: show the entry of `out-of-scope.md` first; Applied removes it there
- When the next `to-spec` run will cover this decision ticket in a changelog entry ([../pipeline-rules/CHANGELOG-RULES.md](../pipeline-rules/CHANGELOG-RULES.md)): per Applied decision, collect what that file requires (its "Reversible, Reach, For whoever builds": the state it reads is the one when the entry is written) into the entry's `Consequences:` line

## 5. Resolve and fold back

At the end of the session, after the PM confirms.

1. **Confirmation.** The frontier is empty → say so in one line, naming what the session covered
   - The PM confirms the shared understanding → go on to the records
   - The PM does not confirm → nothing is written; the PM's correction reopens the frontier and the session continues until the PM confirms
   - No rank question and no reasons list is asked, before or after
2. **Records.** Only after the confirmation, in one go: per Applied decision ticket, `domain-modeling` writes the Answer (with a no-reason marker per [../wayfinder/TICKET-FORMAT.md](../wayfinder/TICKET-FORMAT.md), "Facts" for each decision still without a PM-given reason after the ask) and one `reasons.md` entry per decision with a PM-given reason, none for a fact and none for a marked decision ("Record on resolving a decision ticket"); per Not done or Deferred item, the `out-of-scope.md` entry; then the status and the map.
3. **Status.** Set each decision ticket's `Status:` as section 4 says; a decision ticket settled `resolved` or `out-of-scope` moves to `tickets/closed/` in the same operation, links recomputed ([../wayfinder/TICKET-FORMAT.md](../wayfinder/TICKET-FORMAT.md), "Claim and resolve"); `claimed` does not move.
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
