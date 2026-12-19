# Filing findings as decision tickets

How a skill that finds something puts it on a feature's map. The single definition; `check`, `spec-review`, `collect`, `spec-test`, `triage` and the write-code skill `code-review` all use this one. The PM's own filing through `wayfinder` is in [SKILL.md](SKILL.md), "File items"; this file adds only what a filing skill does differently from the PM.

## Origins

| Skill | `Origin:` |
|---|---|
| `check` (every kind) | `check` |
| `spec-review` | `review` |
| `collect` | `collected` |
| `spec-test` | `test` |
| `triage` (idea scoped to a feature in work) | `idea` |
| `to-questionnaire` answers, filed by the PM's session | `questionnaire` |
| `code-review`, a building session | `build` |

## Steps

1. **Frozen?** The map has a `Frozen:` line → the one frozen question ([STATE.md](STATE.md), "The frozen rule"); without a yes, file nothing and report the findings in the conversation
2. **Requester.** The PM named who asked → `Requested by: <name> · <date>` on every decision ticket of the request ([TICKET-FORMAT.md](TICKET-FORMAT.md)); nobody named → no line, and no one is asked. A run with no findings files nothing
3. **State.** `State:` is the map's `State:` of this moment, in the profile's own state names
4. **Decision tickets.** One per finding, in [TICKET-FORMAT.md](TICKET-FORMAT.md):
   - Number: next free `NN` across `tickets/open/` and `tickets/closed/`, listed again just before the file is created; created without overwriting an existing file
   - `Origin:` from the table
   - `State:` from step 3; `Requested by:` from step 2 when there is one
   - `Type:` `grilling`; `research` when the finding waits on a fact; `task` when work must happen before the question can be decided; a certain fix is never filed, [../pipeline-rules/FINDINGS.md](../pipeline-rules/FINDINGS.md) fixes it in the run
   - `Driver:` `HITL`; `AFK` for `research`
   - `Status: open` — created in `tickets/open/`
   - `## Question`: the finding as one question the PM can answer
   - `## Context`: links to the finding in the skill's own record and to what it is about (spec passage, another feature's decision, a rule, a source comment); links, not copies
   - No `## Answer`
5. **Before writing.**
   - An open decision ticket already asks the same question → link the finding to it, write no second one
   - Several findings that are one question → one decision ticket, every finding links to it
6. **Tell the PM.** The filed decision tickets by number and title, one line each; resolving them is `/grill-with-docs <ID>`, decision ticket numbers optional to narrow it

## Boundaries

A filing skill writes the decision tickets and its own record. The spec, `reasons.md`, `out-of-scope.md`, an Answer, a `Status:` beyond `open` and the map's `State:` stay untouched.
