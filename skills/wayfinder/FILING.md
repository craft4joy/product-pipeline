# Filing findings as decision tickets

How a skill that finds something puts it on a feature's map. The single definition; `check`, `spec-review`, `collect`, `spec-test`, `triage` and the write-code skill `code-review` all use this one. Opening the round itself is [ROUNDS.md](ROUNDS.md); this file adds only what a filing skill does differently from the PM.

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

1. **Frozen?** The map has a `Frozen:` line → file nothing; report the findings in the conversation and offer a new idea linked to the feature ([STATE.md](STATE.md), "A frozen feature")
2. **Round kind.** From the profile's `round-kinds` ([../pipeline-rules/PROFILE.md](../pipeline-rules/PROFILE.md)):
   - The map has a `Catch-up:` line, its round is open and that round's kind lists this skill's origin in `fed-by` → that round, no question ([CATCH-UP.md](CATCH-UP.md))
   - A kind the skill's own step names for this finding → that kind, when the profile defines it
   - Otherwise, candidates: kinds whose `fed-by` lists this skill's origin and whose `opens-in` admits the map's `State:`
   - One candidate → that kind; several, or none → ask the PM, offering the kinds that open in the current state
3. **Round.** [ROUNDS.md](ROUNDS.md) steps 3 and 4: file into an open round of that kind, else add the next `{kind}-{n}` row with the state stamp; ask for the requester when the kind records one. A run with no findings opens no round
4. **Decision tickets.** One per finding, in [TICKET-FORMAT.md](TICKET-FORMAT.md):
   - Number: next free `NN` across `tickets/open/` and `tickets/closed/`
   - `Origin:` from the table
   - `Type:` `grilling`; `research` when the finding waits on a fact; `task` when it is a repair with nothing to decide
   - `Driver:` `HITL`; `AFK` for `research`
   - `Status: open` — created in `tickets/open/`
   - `## Question`: the finding as one question the PM can answer
   - `## Context`: links to the finding in the skill's own record and to what it is about (spec passage, another feature's decision, a rule, a source comment); links, not copies
   - No `## Answer`
5. **Before writing.**
   - An open decision ticket already asks the same question → link the finding to it, write no second one
   - Several findings that are one question → one decision ticket, every finding links to it
6. **Tell the PM.** Round id, number of decision tickets, one line each; resolving them is `/grill-with-docs <ID> <round id>`

## Boundaries

A filing skill writes the decision tickets, the round's row on the map and its own record. The spec, `reasons.md`, `out-of-scope.md`, an Answer, a `Status:` beyond `open` and the map's `State:` stay untouched.
