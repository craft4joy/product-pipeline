---
name: grill-with-docs
description: A relentless interview on a feature's decision tickets, context first, which also writes the records (answers, reasons, glossary, rules) once the PM confirms. Use when decision tickets of a feature are open and the PM wants them settled, or says to grill a feature.
argument-hint: '[F-12] [<decision ticket numbers>]'
---

Call the Skill tool twice, for "grilling" and "domain-modeling". Everything below places that interview in a feature: what it reads first, what it works on, what it writes at the end.

Invoked with a feature id, and optionally decision ticket numbers to narrow it: `/grill-with-docs F-12`, `/grill-with-docs F-12 07`, `/grill-with-docs F-12 07 09`. No feature id: [../pipeline-rules/SKILL-RULES.md](../pipeline-rules/SKILL-RULES.md), "Which feature is meant". Run unattended, a step that needs the PM stops and reports ("Unattended runs" there).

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
    M --> N["next step"]
```

## 1. Scope

1. Read `pipeline.yaml` at the workspace root (what its keys mean: [../pipeline-rules/PROFILE.md](../pipeline-rules/PROFILE.md)) and the feature's map.
2. A `Frozen:` line on the map → the one frozen question, [../wayfinder/STATE.md](../wayfinder/STATE.md), "The frozen rule". No map → say that `/wayfinder` charts one, and stop.
3. Pick the decision tickets:
   - Numbers named → those decision tickets; one that is blocked, `claimed` or already closed is not taken: say which and why (its blocker, or its status), and go on with the rest
   - None named → the whole frontier
   - Frontier: [../wayfinder/TICKET-FORMAT.md](../wayfinder/TICKET-FORMAT.md)
4. Sort by `Type:`:
   - `grilling` → this session
   - `research` → a background sub-agent each, calling the Skill tool with "research"; findings to `material/`; the sub-agent rules are in [../pipeline-rules/SKILL-RULES.md](../pipeline-rules/SKILL-RULES.md), "Sub-agents"
   - `prototype`, `task` → named to the PM as work for `/wayfinder <ID>`, left open, not claimed
5. **Claim** every `grilling` and `research` decision ticket ([../wayfinder/TICKET-FORMAT.md](../wayfinder/TICKET-FORMAT.md), "Claim and resolve") before any work, so before a research sub-agent starts.

Done when the PM has seen, by name, what this session covers and what it leaves.

## 2. Triage by the gate

Only for a decision ticket whose `State:` line holds a state that has a gate in the profile's `gates`.

- A gated decision ticket still open meets its gate again at the start of every session
- Put the gate's question per decision ticket, with a suggested answer, before any other question on it; the PM decides whether the gate is reached and has the last word
- Passes → it is grilled like any other; nothing is recorded on the decision ticket
- Fails → Not done or Deferred (per the profile's `deferred-outcome`), as the table in section 4 says

## 3. The interview

The decision tickets are the roots of the design tree; their `Blocked by:` lines are its first edges; the questions each one opens are its branches.

- **Context first.** Before every round of questions, run the context lookup for the topics that round touches: [../domain-modeling/CONTEXT-LOOKUP.md](../domain-modeling/CONTEXT-LOOKUP.md). Its table decides what is asked, what is shown as already answered, and what is recommended.
- **Mode**: the whole frontier in one numbered round, as `grilling` describes
- **Terms** are read from the glossary at the docs home ([../pipeline-rules/PROFILE.md](../pipeline-rules/PROFILE.md), "Docs").
- **Facts are looked up, never asked.** In this order: the context lookup, the tech-documentation (`tech-documentation/<product>/`, or `docs/tech-documentation/` of the code repo, no product subfolder, with `tech-documentation.home: code-repo`; with several products, the folder of the product the decision ticket touches), the code where it can be read, a background sub-agent that calls the Skill tool with "research". A round waits for a fact it depends on; the other questions go ahead. A fact found or stated is recorded under `### Facts` with its source ([../wayfinder/TICKET-FORMAT.md](../wayfinder/TICKET-FORMAT.md), "Answer"); what should hold as behaviour is asked as a decision.
- **A question only someone else can answer** is not put to the PM as a choice:
  - A `Consulted:` line in its Context → they were asked; go on with what they said
  - None → ask the PM: has this already been put to them? Yes → write `Consulted: <who>, <date>` into the Context and go on with what they said
  - No → leave its decision ticket open, with a pointer in its Context, and tell the PM to run `/to-questionnaire` for it (the document goes to `material/`; the answers come back as decision tickets with `Origin: questionnaire`)
- **Reason per decision.** Asked and settled by the reply grammar in [../domain-modeling/SKILL.md](../domain-modeling/SKILL.md), "Ask for the reason"; nothing is restated here
- **Rank in the reply.** Only the PM ranks, in its own words in its reply to a decision; the default is `must`; the agent never asks for a rank or proposes one ([../to-spec/SPEC-RULES.md](../to-spec/SPEC-RULES.md), "Requirement ranking")
  - A rank below `must` is named → the agent says in the same round which `must` decisions of the session depend on it, if any; the PM settles that in the next reply
  - A named rank is written as the decision's `Rank:` line
- **Interaction.** The map says `Interaction spec: required` ([../wayfinder/MAP-FORMAT.md](../wayfinder/MAP-FORMAT.md)) → for every screen a decision ticket in scope touches, ask the interaction questions too, one group per heading of [../to-spec/INTERACTION-TEMPLATE.md](../to-spec/INTERACTION-TEMPLATE.md) that the screen has:
  - `Navigation`: where the user comes from, and who does not get there
  - `Screen states`: empty, loading, error, no permission; "not applicable" is an answer, with its cause
  - `Click-through` and `Shown on interaction`: per element a user acts on, what they do, what happens, what is shown
  - `Prototypes`, `Per section`: only as that template asks for them
  - Such a decision's `reasons.md` entry carries the topic `interaction`; where it puts a behaviour rule in front of the user, its Answer names that rule's id
  - "How should it look or behave" is the question → offer a prototype first: a decision ticket of type `prototype` ([../wayfinder/SKILL.md](../wayfinder/SKILL.md), "Decision tickets")
  - The line is absent or `none`, and the answers describe screens → ask whether the feature needs an interaction spec; a yes is written to the map in the fold-back
- **Taken over.** A decision ticket with `Taken over:` in its Context ([../wayfinder/CATCH-UP.md](../wayfinder/CATCH-UP.md)): show the passage it points to; per rule in it ask whether it still holds, and for the original reason
  - "As built" or "as specified" alone is no reason ([../domain-modeling/REASONS-FORMAT.md](../domain-modeling/REASONS-FORMAT.md), "Entry")
  - Holds → the Answer states what the passage specifies, one decision per rule; no rejected options are invented
  - No reason found after the ask → no entry; the Answer carries the no-reason marker with cause `none given when asked` ([../wayfinder/TICKET-FORMAT.md](../wayfinder/TICKET-FORMAT.md), "Facts")
  - Pointing to an earlier Answer whose decision lacks an entry: the reason given → the entry is written under that Answer's id, `source:` that decision ticket; this one's Answer notes it under `### Facts`
  - No longer holds → decided anew, like any other question
- **A new question outside the decision tickets in scope**: the fog-or-decision-ticket test ([../wayfinder/SKILL.md](../wayfinder/SKILL.md), "Fog of war"); note it for the fold-back, do not chase it now.
- **Past the destination** → ruled out of scope, section 4.

Done when the frontier of the scope is empty, except the `prototype` and `task` decision tickets named in section 1 and left open, and every fact is looked up; the PM's confirmation follows in section 5.

## 4. Outcome per item

Grill for the best solution: a wish is never trimmed because time might be short; it is ranked (section 3, "Rank in the reply").

Every decision ticket of the session ends as exactly one of:

| Outcome | When | Recorded as |
|---|---|---|
| **Applied** | one or more decisions were taken; also "it stays as it is", with its reason; also a glossary-only item, or facts only | Answer and `reasons.md` entries as [../domain-modeling/SKILL.md](../domain-modeling/SKILL.md), "Record on resolving a decision ticket" says; `Status: resolved` |
| **Not done** | failed the gate, or sits past the destination, and is not planned elsewhere | `Status: out-of-scope`; `out-of-scope.md` entry, `kind: not done` |
| **Deferred** | as Not done, and goes on by the profile's `deferred-outcome` | `Status: out-of-scope`; `out-of-scope.md` entry, `kind: deferred`; the idea is created with `Related to:` this feature and linked from the entry |
| **Still open** | waits for a fact, a questionnaire or a blocker | `Status: open` again; a pointer in its Context |

- A finding of a check that the PM accepts as it is is Applied, a known gap ([../domain-modeling/REASONS-FORMAT.md](../domain-modeling/REASONS-FORMAT.md), "Known gaps"); one that ends Not done or Deferred while its effect remains after release: ask whether it is also a known gap, and record it if yes
- An item that reverses an active decision: show the old decision with its reason next to the new wish; Applied supersedes it, written as [../domain-modeling/SKILL.md](../domain-modeling/SKILL.md), "Record on resolving a decision ticket", step 4, says
- An item that brings an exclusion back: show the entry of `out-of-scope.md` first; Applied removes it there
- When the next `to-spec` run will cover this decision ticket in a changelog entry ([../pipeline-rules/CHANGELOG-RULES.md](../pipeline-rules/CHANGELOG-RULES.md)): per Applied decision, collect what that file requires, at the moment the entry is written, into the entry's `Consequences:` line

## 5. Resolve and fold back

At the end of the session, after the PM confirms.

1. **Confirmation.** The frontier is empty → say so in one line, naming what the session covered
   - The PM confirms the shared understanding → go on to the records
   - The PM does not confirm → nothing is written; the PM's correction reopens the frontier and the session continues until the PM confirms
2. **Records.** Only after the confirmation, in one go: per Applied decision ticket, `domain-modeling` writes the Answer and the `reasons.md` entries ("Record on resolving a decision ticket"); per Not done or Deferred item, the `out-of-scope.md` entry; then the status and the map.
3. **Status.** Set each decision ticket's `Status:` as section 4 says, and resolve it or rule it out as [../wayfinder/TICKET-FORMAT.md](../wayfinder/TICKET-FORMAT.md), "Claim and resolve" says (it owns the `Resolved:` stamp and the move to `tickets/closed/`).
4. **Map**, per [../wayfinder/MAP-FORMAT.md](../wayfinder/MAP-FORMAT.md):
   - Decisions so far: one line per resolved decision ticket, by name, with gist and decision ids
   - Not yet specified: graduate every patch the answers made specifiable into new decision tickets ([../wayfinder/SKILL.md](../wayfinder/SKILL.md), "File items"), each with the map's current `State:`; clear it, or a patch that is already a live decision ticket; add fog the session surfaced
   - `State:` is not touched
   - `Interaction spec:` set or changed, only when the PM decided it in this session
5. **Read back** what steps 2 to 4 wrote: per resolved or ruled-out decision ticket, the Answer, its `reasons.md` entries (or marker), its place in `tickets/closed/` and its map line; per Not done or Deferred item, its `out-of-scope.md` entry and, when deferred, its idea. A failure: stop and report which file and what is missing; no report of success, and the run still ends with the next-step line.
6. **Report**, by name: what was applied, what was ruled out, what stays open and what it waits for, what is new on the frontier.
7. **Next step**, the last line: [../pipeline-rules/SKILL.md](../pipeline-rules/SKILL.md), "Next step". When the session left something open, add what it waits for: a frontier not empty → `/grill-with-docs <ID>` again; a decision that shifted the problem or the proposed solution → `/wayfinder <ID>` to redraft the destination.
